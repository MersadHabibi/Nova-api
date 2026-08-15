import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1786619565504 implements MigrationInterface {
    name = 'Migration1786619565504'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "workspace_member_boards" DROP CONSTRAINT "workspace_member_boards_workspace_member_id_workspace_members_i"`);
        await queryRunner.query(`ALTER TABLE "workspace_member_boards" DROP CONSTRAINT "workspace_member_boards_board_id_boards_id_fk"`);
        await queryRunner.query(`ALTER TABLE "workspace_members" DROP CONSTRAINT "workspace_members_user_id_users_id_fk"`);
        await queryRunner.query(`ALTER TABLE "workspace_members" DROP CONSTRAINT "workspace_members_workspace_id_workspaces_id_fk"`);
        await queryRunner.query(`ALTER TABLE "boards" DROP CONSTRAINT "boards_workspace_id_workspaces_id_fk"`);
        await queryRunner.query(`CREATE TABLE "cards" ("id" SERIAL NOT NULL, "column_id" integer NOT NULL, "title" character varying(255) NOT NULL, "description" text, "position" integer NOT NULL, CONSTRAINT "PK_5f3269634705fdff4a9935860fc" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "columns" ("id" SERIAL NOT NULL, "board_id" integer NOT NULL, "title" character varying(255) NOT NULL, "position" integer NOT NULL, CONSTRAINT "PK_4ac339ccbbfed1dcd96812abbd5" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "email_invites" ("id" SERIAL NOT NULL, "token" character varying(64) NOT NULL, "email" character varying(255) NOT NULL, "workspace_id" integer NOT NULL, "board_id" integer, "role" character varying(50) NOT NULL, "invited_by_user_id" integer NOT NULL, "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "accepted_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "UQ_dd9feddcb3cf1d0d86572402e91" UNIQUE ("token"), CONSTRAINT "PK_f82b745b77d34483058097c3f9a" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "invite_links" ("id" SERIAL NOT NULL, "token" character varying(64) NOT NULL, "workspace_id" integer NOT NULL, "board_id" integer, "role" character varying(50) NOT NULL, "created_by_user_id" integer NOT NULL, "revoked_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "UQ_f1c74b159627ace408af32c879e" UNIQUE ("token"), CONSTRAINT "PK_df46bd981abebf8f78c5e334705" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "workspace_member_boards" ADD CONSTRAINT "UQ_d59a5491ebda262c81c24a279f0" UNIQUE ("workspace_member_id", "board_id")`);
        await queryRunner.query(`ALTER TABLE "workspace_members" ADD CONSTRAINT "UQ_4896b609c71ca5ad20ad662077b" UNIQUE ("user_id", "workspace_id")`);
        await queryRunner.query(`ALTER TABLE "cards" ADD CONSTRAINT "FK_ce7087ed72b4e5e5a0c72a8c5aa" FOREIGN KEY ("column_id") REFERENCES "columns"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "columns" ADD CONSTRAINT "FK_3f88407849daf390e93035b15ef" FOREIGN KEY ("board_id") REFERENCES "boards"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "workspace_member_boards" ADD CONSTRAINT "FK_a3be1579062168da141316d354b" FOREIGN KEY ("workspace_member_id") REFERENCES "workspace_members"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "workspace_member_boards" ADD CONSTRAINT "FK_30b2e8dfee760462903e29aec5c" FOREIGN KEY ("board_id") REFERENCES "boards"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "workspace_members" ADD CONSTRAINT "FK_4e83431119fa585fc7aa8b817db" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "workspace_members" ADD CONSTRAINT "FK_4a7c584ddfe855379598b5e20fd" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "boards" ADD CONSTRAINT "FK_bf217cf96eaeb253a7cd35b52ad" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "email_invites" ADD CONSTRAINT "FK_bcea7bde610b3ea52c0fe71b179" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "email_invites" ADD CONSTRAINT "FK_4dfb18884e0124a9cd757ec49f9" FOREIGN KEY ("board_id") REFERENCES "boards"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "email_invites" ADD CONSTRAINT "FK_eb7e02d48771971fcb499c1866c" FOREIGN KEY ("invited_by_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "invite_links" ADD CONSTRAINT "FK_6eccd8f45a092d8106f5e30ca6a" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "invite_links" ADD CONSTRAINT "FK_ae5b82300624597c110b71f29b4" FOREIGN KEY ("board_id") REFERENCES "boards"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "invite_links" ADD CONSTRAINT "FK_99ce0fb42f39ff8aa2d0d110f53" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "invite_links" DROP CONSTRAINT "FK_99ce0fb42f39ff8aa2d0d110f53"`);
        await queryRunner.query(`ALTER TABLE "invite_links" DROP CONSTRAINT "FK_ae5b82300624597c110b71f29b4"`);
        await queryRunner.query(`ALTER TABLE "invite_links" DROP CONSTRAINT "FK_6eccd8f45a092d8106f5e30ca6a"`);
        await queryRunner.query(`ALTER TABLE "email_invites" DROP CONSTRAINT "FK_eb7e02d48771971fcb499c1866c"`);
        await queryRunner.query(`ALTER TABLE "email_invites" DROP CONSTRAINT "FK_4dfb18884e0124a9cd757ec49f9"`);
        await queryRunner.query(`ALTER TABLE "email_invites" DROP CONSTRAINT "FK_bcea7bde610b3ea52c0fe71b179"`);
        await queryRunner.query(`ALTER TABLE "boards" DROP CONSTRAINT "FK_bf217cf96eaeb253a7cd35b52ad"`);
        await queryRunner.query(`ALTER TABLE "workspace_members" DROP CONSTRAINT "FK_4a7c584ddfe855379598b5e20fd"`);
        await queryRunner.query(`ALTER TABLE "workspace_members" DROP CONSTRAINT "FK_4e83431119fa585fc7aa8b817db"`);
        await queryRunner.query(`ALTER TABLE "workspace_member_boards" DROP CONSTRAINT "FK_30b2e8dfee760462903e29aec5c"`);
        await queryRunner.query(`ALTER TABLE "workspace_member_boards" DROP CONSTRAINT "FK_a3be1579062168da141316d354b"`);
        await queryRunner.query(`ALTER TABLE "columns" DROP CONSTRAINT "FK_3f88407849daf390e93035b15ef"`);
        await queryRunner.query(`ALTER TABLE "cards" DROP CONSTRAINT "FK_ce7087ed72b4e5e5a0c72a8c5aa"`);
        await queryRunner.query(`ALTER TABLE "workspace_members" DROP CONSTRAINT "UQ_4896b609c71ca5ad20ad662077b"`);
        await queryRunner.query(`ALTER TABLE "workspace_member_boards" DROP CONSTRAINT "UQ_d59a5491ebda262c81c24a279f0"`);
        await queryRunner.query(`DROP TABLE "invite_links"`);
        await queryRunner.query(`DROP TABLE "email_invites"`);
        await queryRunner.query(`DROP TABLE "columns"`);
        await queryRunner.query(`DROP TABLE "cards"`);
        await queryRunner.query(`ALTER TABLE "boards" ADD CONSTRAINT "boards_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "workspace_members" ADD CONSTRAINT "workspace_members_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "workspace_members" ADD CONSTRAINT "workspace_members_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "workspace_member_boards" ADD CONSTRAINT "workspace_member_boards_board_id_boards_id_fk" FOREIGN KEY ("board_id") REFERENCES "boards"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "workspace_member_boards" ADD CONSTRAINT "workspace_member_boards_workspace_member_id_workspace_members_i" FOREIGN KEY ("workspace_member_id") REFERENCES "workspace_members"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

}
